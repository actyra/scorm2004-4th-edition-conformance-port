// @port java:org.adl.api.ecmascript.APIErrorManager
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/api/ecmascript/APIErrorManager.java, read beside
// Vineflower's text (the same in every method). The constructor's 259 put() statements were generated
// from CFR's text in source order by a one-off script that also required Vineflower's sequence to be
// identical. The replay (oracle/scenarios/errors.ts) reads every key of all four tables back from the
// original, so the tables are checked against the class file, not against the script.
//
// Kept as the original has them:
// - mCurrentErrorCode is static: every APIErrorManager shares one current error, and each constructor
//   resets it to 0.
// - Both modes fill all four tables, each with its own mapping of internal codes to public ones:
//   SCORM_2004_API (2) to SCORM 2004 codes, SCORM_1_2_API (1) to SCORM 1.2 codes (internal 112, for
//   instance, is "112" in one and "301" in the other). Any other mode fills nothing, so
//   getCurrentErrorCode() is "0" and isValidErrorCode() false whatever is set.
// - The abstract-code map (public code to internal code) is not the inverse of mErrorCodes. In 2004
//   mode it maps each of the 26 public codes to itself, so the internal codes 1000-1009, 2000 and 9000
//   are reachable only through the no-argument forms. In 1.2 mode it has 11 entries, two of them into
//   internal codes ("202" to 1000, "203" to 1003), and "301" to 403, "401" to 402 and so on.
// - getErrorDescription() and getErrorDiagnostic() return null for a current code with no entry.
// - new Integer(n) is the number n and new String(s) the string s: the tables are compared only with
//   equals() and hashCode(), never by reference.
// - `(String)` / `(Integer)` on values from the four tables: they are private and filled only here, with
//   String values (codes, messages, diagnostics) and Integer values (abstract map)
//   (translation-conventions.md section 4, "Casts", site C5).
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import { registerClass } from "../../../../java/classes.ts";

export class APIErrorManager {
  static readonly $javaName: string = "org.adl.api.ecmascript.APIErrorManager";

  // @port java:org.adl.api.ecmascript.APIErrorManager#SCORM_1_2_API:I
  static readonly SCORM_1_2_API: number = 1;
  // @port java:org.adl.api.ecmascript.APIErrorManager#SCORM_2004_API:I
  static readonly SCORM_2004_API: number = 2;
  // @port java:org.adl.api.ecmascript.APIErrorManager#mCurrentErrorCode:I
  private static mCurrentErrorCode: number = 0;
  // @port java:org.adl.api.ecmascript.APIErrorManager#mErrorCodes:Ljava/util/Hashtable;
  private mErrorCodes: JavaHashtable<number, string> | null = null;
  // @port java:org.adl.api.ecmascript.APIErrorManager#mErrorMessages:Ljava/util/Hashtable;
  private mErrorMessages: JavaHashtable<number, string> | null = null;
  // @port java:org.adl.api.ecmascript.APIErrorManager#mErrorDiagnostics:Ljava/util/Hashtable;
  private mErrorDiagnostics: JavaHashtable<number, string> | null = null;
  // @port java:org.adl.api.ecmascript.APIErrorManager#mAbstErrors:Ljava/util/Hashtable;
  private mAbstErrors: JavaHashtable<string, number> | null = null;

  // @port java:org.adl.api.ecmascript.APIErrorManager#<clinit>()V
  static $clinit(): void {
    APIErrorManager.mCurrentErrorCode = 0;
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#<init>(I)V
  private init$I(n: number): void {
    // super(): java.lang.Object
    APIErrorManager.mCurrentErrorCode = 0;
    this.mErrorCodes = new JavaHashtable<number, string>(211);
    this.mErrorMessages = new JavaHashtable<number, string>(59);
    this.mErrorDiagnostics = new JavaHashtable<number, string>(59);
    this.mAbstErrors = new JavaHashtable<string, number>(59);
    if (n === 2) {
      this.mErrorCodes!.put(0, "0");
      this.mErrorCodes!.put(101, "101");
      this.mErrorCodes!.put(102, "102");
      this.mErrorCodes!.put(103, "103");
      this.mErrorCodes!.put(104, "104");
      this.mErrorCodes!.put(111, "111");
      this.mErrorCodes!.put(112, "112");
      this.mErrorCodes!.put(113, "113");
      this.mErrorCodes!.put(122, "122");
      this.mErrorCodes!.put(123, "123");
      this.mErrorCodes!.put(132, "132");
      this.mErrorCodes!.put(133, "133");
      this.mErrorCodes!.put(142, "142");
      this.mErrorCodes!.put(143, "143");
      this.mErrorCodes!.put(201, "201");
      this.mErrorCodes!.put(301, "301");
      this.mErrorCodes!.put(351, "351");
      this.mErrorCodes!.put(391, "391");
      this.mErrorCodes!.put(401, "401");
      this.mErrorCodes!.put(402, "402");
      this.mErrorCodes!.put(403, "403");
      this.mErrorCodes!.put(404, "404");
      this.mErrorCodes!.put(405, "405");
      this.mErrorCodes!.put(406, "406");
      this.mErrorCodes!.put(407, "407");
      this.mErrorCodes!.put(408, "408");
      this.mErrorCodes!.put(1000, "301");
      this.mErrorCodes!.put(1001, "301");
      this.mErrorCodes!.put(1002, "301");
      this.mErrorCodes!.put(1003, "351");
      this.mErrorCodes!.put(1004, "301");
      this.mErrorCodes!.put(1005, "351");
      this.mErrorCodes!.put(1006, "351");
      this.mErrorCodes!.put(1007, "351");
      this.mErrorCodes!.put(2000, "404");
      this.mErrorCodes!.put(9000, "401");
      this.mErrorCodes!.put(1008, "301");
      this.mErrorCodes!.put(1009, "351");
      this.mErrorMessages!.put(0, "No Error");
      this.mErrorMessages!.put(101, "General Exception");
      this.mErrorMessages!.put(102, "General Initialization Error");
      this.mErrorMessages!.put(103, "Already Initialized");
      this.mErrorMessages!.put(104, "Content Instance Terminated");
      this.mErrorMessages!.put(111, "General Termination Failure");
      this.mErrorMessages!.put(112, "Termination Before Initialization");
      this.mErrorMessages!.put(113, "Termination After Termination");
      this.mErrorMessages!.put(122, "Retrieve Data Before Initialization");
      this.mErrorMessages!.put(123, "Retrieve Data After Termination");
      this.mErrorMessages!.put(132, "Store Data Before Initialization");
      this.mErrorMessages!.put(133, "Store Data After Termination");
      this.mErrorMessages!.put(142, "Commit Before Initialization");
      this.mErrorMessages!.put(143, "Commit After Termination");
      this.mErrorMessages!.put(201, "General Argument Error");
      this.mErrorMessages!.put(301, "General Get Failure");
      this.mErrorMessages!.put(351, "General Set Failure");
      this.mErrorMessages!.put(391, "General Commit Failure");
      this.mErrorMessages!.put(401, "Undefined Data Model Element");
      this.mErrorMessages!.put(402, "Unimplemented Data Model Element");
      this.mErrorMessages!.put(403, "Data Model Element Value Not Initialized");
      this.mErrorMessages!.put(404, "Data Model Element Is Read Only");
      this.mErrorMessages!.put(405, "Data Model Element Is Write Only");
      this.mErrorMessages!.put(406, "Data Model Element Type Mismatch");
      this.mErrorMessages!.put(407, "Data Model Element Value Out Of Range");
      this.mErrorMessages!.put(408, "Data Model Dependency Not Established");
      this.mErrorMessages!.put(1000, "General Get Failure");
      this.mErrorMessages!.put(1001, "General Get Failure");
      this.mErrorMessages!.put(1002, "General Get Failure");
      this.mErrorMessages!.put(1003, "General Set Failure");
      this.mErrorMessages!.put(1004, "General Get Failure");
      this.mErrorMessages!.put(1005, "General Get Failure");
      this.mErrorMessages!.put(1006, "General Set Failure");
      this.mErrorMessages!.put(1007, "General Set Failure");
      this.mErrorMessages!.put(2000, "Data Model Element Is Read Only");
      this.mErrorMessages!.put(9000, "Undefined Data Model Element");
      this.mErrorMessages!.put(1008, "General Get Failure");
      this.mErrorMessages!.put(1009, "General Set Failure");
      this.mErrorDiagnostics!.put(0, "No Error");
      this.mErrorDiagnostics!.put(101, "General Exception");
      this.mErrorDiagnostics!.put(102, "General Initialization Error");
      this.mErrorDiagnostics!.put(103, "Already Initialized");
      this.mErrorDiagnostics!.put(104, "Content Instance Terminated");
      this.mErrorDiagnostics!.put(111, "General Termination Failure");
      this.mErrorDiagnostics!.put(112, "Termination Before Initialization");
      this.mErrorDiagnostics!.put(113, "Termination After Termination");
      this.mErrorDiagnostics!.put(122, "Retrieve Data Before Initialization");
      this.mErrorDiagnostics!.put(123, "Retrieve Data After Termination");
      this.mErrorDiagnostics!.put(132, "Store Data Before Initialization");
      this.mErrorDiagnostics!.put(133, "Store Data After Termination");
      this.mErrorDiagnostics!.put(142, "Commit Before Initialization");
      this.mErrorDiagnostics!.put(143, "Commit After Termination");
      this.mErrorDiagnostics!.put(201, "General Argument Error");
      this.mErrorDiagnostics!.put(301, "General Get Failure");
      this.mErrorDiagnostics!.put(351, "General Set Failure");
      this.mErrorDiagnostics!.put(391, "General Commit Failure");
      this.mErrorDiagnostics!.put(401, "Undefined Data Model Element");
      this.mErrorDiagnostics!.put(402, "Unimplemented Data Model Element");
      this.mErrorDiagnostics!.put(403, "Data Model Element Value Not Initialized");
      this.mErrorDiagnostics!.put(404, "Data Model Element Is Read Only");
      this.mErrorDiagnostics!.put(405, "Data Model Element Is Write Only");
      this.mErrorDiagnostics!.put(406, "Data Model Element Type Mismatch");
      this.mErrorDiagnostics!.put(407, "Data Model Element Value Out Of Range");
      this.mErrorDiagnostics!.put(408, "Data Model Dependency Not Established");
      this.mErrorDiagnostics!.put(1000, "Data Model Element does not have Children");
      this.mErrorDiagnostics!.put(1001, "Data Model Element does not have Count");
      this.mErrorDiagnostics!.put(1002, "Data Model Element does not have Version");
      this.mErrorDiagnostics!.put(1003, "Data Model Array Set out of Order");
      this.mErrorDiagnostics!.put(1004, "Value Out of Range");
      this.mErrorDiagnostics!.put(1005, "No Element Specified");
      this.mErrorDiagnostics!.put(1006, "Value is not Unique");
      this.mErrorDiagnostics!.put(1007, "Error - Maximum Exceeded");
      this.mErrorDiagnostics!.put(2000, "Data Model Element Is a Keyword");
      this.mErrorDiagnostics!.put(9000, "Request was Invalid");
      this.mErrorDiagnostics!.put(1008, "Invalid Argument Error");
      this.mErrorDiagnostics!.put(1009, "Attempt to overwrite Objective ID");
      this.mAbstErrors!.put("0", 0);
      this.mAbstErrors!.put("101", 101);
      this.mAbstErrors!.put("102", 102);
      this.mAbstErrors!.put("103", 103);
      this.mAbstErrors!.put("104", 104);
      this.mAbstErrors!.put("111", 111);
      this.mAbstErrors!.put("112", 112);
      this.mAbstErrors!.put("113", 113);
      this.mAbstErrors!.put("122", 122);
      this.mAbstErrors!.put("123", 123);
      this.mAbstErrors!.put("132", 132);
      this.mAbstErrors!.put("133", 133);
      this.mAbstErrors!.put("142", 142);
      this.mAbstErrors!.put("143", 143);
      this.mAbstErrors!.put("201", 201);
      this.mAbstErrors!.put("301", 301);
      this.mAbstErrors!.put("351", 351);
      this.mAbstErrors!.put("391", 391);
      this.mAbstErrors!.put("401", 401);
      this.mAbstErrors!.put("402", 402);
      this.mAbstErrors!.put("403", 403);
      this.mAbstErrors!.put("404", 404);
      this.mAbstErrors!.put("405", 405);
      this.mAbstErrors!.put("406", 406);
      this.mAbstErrors!.put("407", 407);
      this.mAbstErrors!.put("408", 408);
    } else if (n === 1) {
      this.mErrorCodes!.put(0, "0");
      this.mErrorCodes!.put(101, "101");
      this.mErrorCodes!.put(102, "101");
      this.mErrorCodes!.put(103, "101");
      this.mErrorCodes!.put(104, "101");
      this.mErrorCodes!.put(111, "101");
      this.mErrorCodes!.put(112, "301");
      this.mErrorCodes!.put(113, "101");
      this.mErrorCodes!.put(122, "301");
      this.mErrorCodes!.put(123, "101");
      this.mErrorCodes!.put(132, "301");
      this.mErrorCodes!.put(133, "101");
      this.mErrorCodes!.put(142, "301");
      this.mErrorCodes!.put(143, "101");
      this.mErrorCodes!.put(201, "201");
      this.mErrorCodes!.put(301, "101");
      this.mErrorCodes!.put(351, "101");
      this.mErrorCodes!.put(391, "101");
      this.mErrorCodes!.put(401, "401");
      this.mErrorCodes!.put(402, "401");
      this.mErrorCodes!.put(403, "301");
      this.mErrorCodes!.put(404, "403");
      this.mErrorCodes!.put(405, "404");
      this.mErrorCodes!.put(406, "405");
      this.mErrorCodes!.put(407, "405");
      this.mErrorCodes!.put(408, "405");
      this.mErrorCodes!.put(1000, "101");
      this.mErrorCodes!.put(1001, "101");
      this.mErrorCodes!.put(1002, "101");
      this.mErrorCodes!.put(1003, "101");
      this.mErrorCodes!.put(1004, "101");
      this.mErrorCodes!.put(1005, "101");
      this.mErrorCodes!.put(1006, "101");
      this.mErrorCodes!.put(1007, "405");
      this.mErrorCodes!.put(2000, "402");
      this.mErrorCodes!.put(9000, "401");
      this.mErrorMessages!.put(0, "No Error");
      this.mErrorMessages!.put(101, "General Exception");
      this.mErrorMessages!.put(102, "General Exception");
      this.mErrorMessages!.put(103, "General Exception");
      this.mErrorMessages!.put(104, "General Exception");
      this.mErrorMessages!.put(111, "General Exception");
      this.mErrorMessages!.put(112, "Not Initialized");
      this.mErrorMessages!.put(113, "General Exception");
      this.mErrorMessages!.put(122, "Not Initialized");
      this.mErrorMessages!.put(123, "General Exception");
      this.mErrorMessages!.put(132, "Not Initialized");
      this.mErrorMessages!.put(133, "General Exception");
      this.mErrorMessages!.put(142, "Not Initialized");
      this.mErrorMessages!.put(143, "General Exception");
      this.mErrorMessages!.put(201, "Invalid Argument Error");
      this.mErrorMessages!.put(301, "General Exception");
      this.mErrorMessages!.put(351, "General Exception");
      this.mErrorMessages!.put(391, "General Exception");
      this.mErrorMessages!.put(401, "Not Implemented Error");
      this.mErrorMessages!.put(402, "Not Implemented Error");
      this.mErrorMessages!.put(403, "Not Initialized");
      this.mErrorMessages!.put(404, "Element is Read Only");
      this.mErrorMessages!.put(405, "Element is Write Only");
      this.mErrorMessages!.put(406, "Incorrect Data Type");
      this.mErrorMessages!.put(407, "Incorrect Data Type");
      this.mErrorMessages!.put(408, "Incorrect Data Type");
      this.mErrorMessages!.put(1000, "General Exception");
      this.mErrorMessages!.put(1001, "General Exception");
      this.mErrorMessages!.put(1002, "General Exception");
      this.mErrorMessages!.put(1003, "General Exception");
      this.mErrorMessages!.put(1004, "General Exception");
      this.mErrorMessages!.put(1005, "General Exception");
      this.mErrorMessages!.put(1006, "General Exception");
      this.mErrorMessages!.put(1007, "Incorrect Data Type");
      this.mErrorMessages!.put(2000, "Invalid Set Value.  Element is a Keyword");
      this.mErrorMessages!.put(9000, "Not Implemented Error");
      this.mErrorDiagnostics!.put(0, "No Error");
      this.mErrorDiagnostics!.put(101, "General Exception");
      this.mErrorDiagnostics!.put(102, "General Initialization Error");
      this.mErrorDiagnostics!.put(103, "Already Initialized");
      this.mErrorDiagnostics!.put(104, "Content Instance Terminated");
      this.mErrorDiagnostics!.put(111, "General Termination Failure");
      this.mErrorDiagnostics!.put(112, "Termination Before Initialization");
      this.mErrorDiagnostics!.put(113, "Termination After Termination");
      this.mErrorDiagnostics!.put(122, "Retrieve Data Before Initialization");
      this.mErrorDiagnostics!.put(123, "Retrieve Data After Termination");
      this.mErrorDiagnostics!.put(132, "Store Data Before Initialization");
      this.mErrorDiagnostics!.put(133, "Store Data After Termination");
      this.mErrorDiagnostics!.put(142, "Commit Before Initialization");
      this.mErrorDiagnostics!.put(143, "Commit After Termination");
      this.mErrorDiagnostics!.put(201, "General Argument Error");
      this.mErrorDiagnostics!.put(301, "General Get Failure");
      this.mErrorDiagnostics!.put(351, "General Set Failure");
      this.mErrorDiagnostics!.put(391, "General Commit Failure");
      this.mErrorDiagnostics!.put(401, "Undefined Data Model Element");
      this.mErrorDiagnostics!.put(402, "Unimplemented Data Model Element");
      this.mErrorDiagnostics!.put(403, "Data Model Element Value Not Initialized");
      this.mErrorDiagnostics!.put(404, "Data Model Element Is Read Only");
      this.mErrorDiagnostics!.put(405, "Data Model Element Is Write Only");
      this.mErrorDiagnostics!.put(406, "Data Model Element Type Mismatch");
      this.mErrorDiagnostics!.put(407, "Data Model Element Value Out Of Range");
      this.mErrorDiagnostics!.put(408, "Data Model Dependency Not Established");
      this.mErrorDiagnostics!.put(1000, "Data Model Element does not have Children");
      this.mErrorDiagnostics!.put(1001, "Data Model Element does not have Count");
      this.mErrorDiagnostics!.put(1002, "Data Model Element does not have Version");
      this.mErrorDiagnostics!.put(1003, "Data Model Array Set out of Order");
      this.mErrorDiagnostics!.put(1004, "Value Out of Range");
      this.mErrorDiagnostics!.put(1005, "No Element Specified");
      this.mErrorDiagnostics!.put(1006, "Value is not Unique");
      this.mErrorDiagnostics!.put(1007, "Error - Maximum Exceeded");
      this.mErrorDiagnostics!.put(2000, "Data Model Element Is a Keyword");
      this.mErrorDiagnostics!.put(9000, "Request was Invalid");
      this.mAbstErrors!.put("0", 0);
      this.mAbstErrors!.put("101", 101);
      this.mAbstErrors!.put("201", 201);
      this.mAbstErrors!.put("202", 1000);
      this.mAbstErrors!.put("203", 1003);
      this.mAbstErrors!.put("301", 403);
      this.mAbstErrors!.put("401", 402);
      this.mAbstErrors!.put("402", 351);
      this.mAbstErrors!.put("403", 404);
      this.mAbstErrors!.put("404", 405);
      this.mAbstErrors!.put("405", 406);
    }
  }
  static new$I(n: number): APIErrorManager {
    const o = new APIErrorManager();
    o.init$I(n);
    return o;
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#getCurrentErrorCode()Ljava/lang/String;
  getCurrentErrorCode(): string {
    const n = APIErrorManager.mCurrentErrorCode; // new Integer(mCurrentErrorCode)
    let string = this.mErrorCodes!.get(n);
    if (string === null) {
      string = "0"; // new String("0")
    }
    return string;
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#setCurrentErrorCode(I)V
  setCurrentErrorCode(n: number): void {
    APIErrorManager.mCurrentErrorCode = n;
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#clearCurrentErrorCode()V
  clearCurrentErrorCode(): void {
    APIErrorManager.mCurrentErrorCode = 0;
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#getErrorDescription(Ljava/lang/String;)Ljava/lang/String;
  getErrorDescription$S(string: string | null): string | null {
    let string2: string | null = "";
    if (string !== null && !(string === "")) {
      const n = this.mAbstErrors!.get(string);
      if (n !== null) {
        string2 = this.mErrorMessages!.get(n);
        // Dead in the original: in both modes every value of mAbstErrors is a key of mErrorMessages (the constructor fills both), so get(n) is not null here.
        /* node:coverage ignore next */
        if (string2 === null) { string2 = ""; }
      } else {
        string2 = "";
      }
    }
    return string2;
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#getErrorDescription()Ljava/lang/String;
  getErrorDescription$(): string | null {
    const n = APIErrorManager.mCurrentErrorCode; // new Integer(mCurrentErrorCode)
    return this.mErrorMessages!.get(n);
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#getErrorDiagnostic(Ljava/lang/String;)Ljava/lang/String;
  getErrorDiagnostic$S(string: string | null): string {
    let string2 = "";
    if (string !== null && !(string === "")) {
      let string3: string | null;
      const n = this.mAbstErrors!.get(string);
      if (n !== null && (string3 = this.mErrorDiagnostics!.get(n)) !== null) {
        string2 = string3;
      }
    } else {
      const n = APIErrorManager.mCurrentErrorCode; // new Integer(mCurrentErrorCode)
      const string4 = this.mErrorDiagnostics!.get(n);
      if (string4 !== null) {
        string2 = string4;
      }
    }
    return string2;
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#getErrorDiagnostic()Ljava/lang/String;
  getErrorDiagnostic$(): string | null {
    const n = APIErrorManager.mCurrentErrorCode; // new Integer(mCurrentErrorCode)
    return this.mErrorDiagnostics!.get(n);
  }

  // @port java:org.adl.api.ecmascript.APIErrorManager#isValidErrorCode(Ljava/lang/String;)Z
  isValidErrorCode(string: string | null): boolean {
    let bl = false;
    const enumeration = this.mErrorCodes!.elements();
    while (!bl && enumeration.hasMoreElements()) {
      const string2 = enumeration.nextElement();
      if (!(string2 === string)) continue;
      bl = true;
    }
    return bl;
  }
}

registerClass(APIErrorManager);
