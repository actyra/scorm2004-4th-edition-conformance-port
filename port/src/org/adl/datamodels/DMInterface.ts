// @port java:org.adl.datamodels.DMInterface
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMInterface.java. Compared with
// Vineflower (2026-12-06): the same statements and handlers.
// The run-time API's entry into the data models: each process* method builds a DMRequest from the SCO's
// strings and hands it to the SCO's SCODataManager.
//
// Kept as the original has them:
// - processGetValue and processSetValue refuse a null or empty element with 1005; processEquals and
//   processValidate refuse only a null one (an empty one reaches DMRequest).
// - The handlers turn NullPointerException and NumberFormatException (and, in processEquals,
//   NoSuchElementException) into 9000. A NullPointerException comes from a null SCODataManager or from
//   deeper in a request; NoSuchElementException from a name with no token at all ("", "."), which
//   processGetValue, processSetValue and processValidate do not catch. IllegalArgumentException (a
//   malformed name) and StringIndexOutOfBoundsException also reach the caller (oracle/golden/dm-interface.json).
// - The four NumberFormatException handlers are dead. Nothing in the try bodies throws one: DMRequest's
//   constructors cannot (parseElement turns every IllegalArgumentException into a plain one, and
//   parseValue's handler is dead, DMRequest.ts); every number parse the data models reach from getValue,
//   setValue, equals and validate is inside a handler that catches it, or reads an index token that
//   RequestToken made only after Integer.parseInt succeeded with a value of 0 or more
//   (SCORM_2004_DMElement.processRequest, SCORM_2004_NAV_DMElement.processRequest). The replay reaches the
//   NullPointerException handlers 32 times, processEquals' NoSuchElementException handler 146 times, and a
//   NumberFormatException handler never (counted 2026-12-06). Only processEquals' shows as a branch; the
//   others are each try's last clause, written with caught, so they need no exemption.
// Each try's handlers are tested in source order with isJava; the last uses caught, which rethrows an
// exception no handler catches (translation-conventions.md section 4, "Catch").
import { DMRequest } from "./DMRequest.ts";
import type { DMProcessingInfo } from "./DMProcessingInfo.ts";
import type { SCODataManager } from "./SCODataManager.ts";
import { caught, deref, isJava } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class DMInterface {
  static readonly $javaName: string = "org.adl.datamodels.DMInterface";

  // @port java:org.adl.datamodels.DMInterface#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): DMInterface {
    const o = new DMInterface();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.DMInterface#processGetValue(Ljava/lang/String;ZLorg/adl/datamodels/SCODataManager;Lorg/adl/datamodels/DMProcessingInfo;)I
  static processGetValue$SZOO(string: string | null, bl: boolean, sCODataManager: SCODataManager | null, dMProcessingInfo: DMProcessingInfo | null): number {
    return DMInterface.processGetValue$SZZOO(string, false, bl, sCODataManager, dMProcessingInfo);
  }

  // @port java:org.adl.datamodels.DMInterface#processGetValue(Ljava/lang/String;ZZLorg/adl/datamodels/SCODataManager;Lorg/adl/datamodels/DMProcessingInfo;)I
  static processGetValue$SZZOO(string: string | null, bl: boolean, bl2: boolean, sCODataManager: SCODataManager | null, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    let dMRequest: DMRequest | null = null;
    if (string !== null && !(string === "")) {
      try {
        dMRequest = DMRequest.new$SZZ(string, bl, bl2);
        n = deref(sCODataManager).getValue(dMRequest, dMProcessingInfo);
      } catch ($e) {
        if (isJava($e, "NullPointerException")) {
          n = 9000;
        } else {
          caught($e, "NumberFormatException");
          n = 9000;
        }
      }
    } else {
      n = 1005;
    }
    void dMRequest;
    return n;
  }

  // @port java:org.adl.datamodels.DMInterface#processSetValue(Ljava/lang/String;Ljava/lang/String;ZLorg/adl/datamodels/SCODataManager;)I
  static processSetValue$SSZO(string: string | null, string2: string | null, bl: boolean, sCODataManager: SCODataManager | null): number {
    return DMInterface.processSetValue$SSZOZ(string, string2, bl, sCODataManager, false);
  }

  // @port java:org.adl.datamodels.DMInterface#processSetValue(Ljava/lang/String;Ljava/lang/String;ZLorg/adl/datamodels/SCODataManager;Z)I
  static processSetValue$SSZOZ(string: string | null, string2: string | null, bl: boolean, sCODataManager: SCODataManager | null, bl2: boolean): number {
    let n = 0;
    let dMRequest: DMRequest | null = null;
    if (string !== null && !(string === "")) {
      if (string2 !== null) {
        try {
          dMRequest = DMRequest.new$SSZ(string, string2, bl);
          n = deref(sCODataManager).setValue$OZ(dMRequest, bl2);
        } catch ($e) {
          if (isJava($e, "NullPointerException")) {
            n = 9000;
          } else {
            caught($e, "NumberFormatException");
            n = 9000;
          }
        }
      } else {
        n = 201;
      }
    } else {
      n = 1005;
    }
    void dMRequest;
    return n;
  }

  // @port java:org.adl.datamodels.DMInterface#processEquals(Ljava/lang/String;Ljava/lang/String;Lorg/adl/datamodels/SCODataManager;)I
  static processEquals(string: string | null, string2: string | null, sCODataManager: SCODataManager | null): number {
    let n = 0;
    let dMRequest: DMRequest | null = null;
    if (string !== null) {
      try {
        dMRequest = DMRequest.new$SSZ(string, string2, false);
        n = deref(sCODataManager).equals$DMRequest(dMRequest);
      } catch ($e) {
        if (isJava($e, "NullPointerException")) {
          n = 9000;
        // Dead in the original: the NumberFormatException handler, for the reason in the header.
        /* node:coverage ignore next */
        } else if (isJava($e, "NumberFormatException")) { n = 9000; } else {
          caught($e, "NoSuchElementException");
          n = 9000;
        }
      }
    } else {
      n = 1005;
    }
    void dMRequest;
    return n;
  }

  // @port java:org.adl.datamodels.DMInterface#processValidate(Ljava/lang/String;Ljava/lang/String;Lorg/adl/datamodels/SCODataManager;)I
  static processValidate(string: string | null, string2: string | null, sCODataManager: SCODataManager | null): number {
    let n = 0;
    let dMRequest: DMRequest | null = null;
    if (string !== null) {
      try {
        dMRequest = DMRequest.new$SSZ(string, string2, false);
        n = deref(sCODataManager).validate(dMRequest);
      } catch ($e) {
        if (isJava($e, "NullPointerException")) {
          n = 9000;
        } else {
          caught($e, "NumberFormatException");
          n = 9000;
        }
      }
    } else {
      n = 1005;
    }
    void dMRequest;
    return n;
  }
}

registerClass(DMInterface);
