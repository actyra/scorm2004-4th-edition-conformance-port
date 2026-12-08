// @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/comm/LMSMessageObject.java
// (Vineflower's text is the same). One message between the LMS test applet's pieces: a function name, a value
// (a String, a Command or a Results) and the time it was made, read from the host clock once in the
// (String, Object) constructor, which every other constructor calls. Serializable in the original; no
// serialization is translated yet, and serialVersionUID is kept as the value the class declares.
import { JavaDate } from "../../../../../../java/Date.ts";
import { registerClass } from "../../../../../../java/classes.ts";
import type { Command } from "../util/Command.ts";
import type { Results } from "../util/Results.ts";

export class LMSMessageObject {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.comm.LMSMessageObject";

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#serialVersionUID:J
  private static readonly serialVersionUID: bigint = 2n;

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#mTimestamp:J
  private mTimestamp: bigint = 0n;
  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#mFunction:Ljava/lang/String;
  private mFunction: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#mValue:Ljava/lang/Object;
  private mValue: unknown = null;

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#<init>(Ljava/lang/String;Ljava/lang/Object;)V
  private init$SObject(string: string | null, object: unknown): void {
    // super(): java.lang.Object
    this.mValue = object;
    this.mFunction = string;
    this.mTimestamp = JavaDate.new$().getTime();
  }
  static new$SObject(string: string | null, object: unknown): LMSMessageObject {
    const o = new LMSMessageObject();
    o.init$SObject(string, object);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#<init>(Ljava/lang/String;Z)V
  private init$SZ(string: string | null, bl: boolean): void {
    this.init$SObject(string, String(bl)); // Boolean.toString(boolean)
  }
  static new$SZ(string: string | null, bl: boolean): LMSMessageObject {
    const o = new LMSMessageObject();
    o.init$SZ(string, bl);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#<init>(Ljava/lang/String;)V
  private init$S(string: string | null): void {
    this.init$SObject(string, "");
  }
  static new$S(string: string | null): LMSMessageObject {
    const o = new LMSMessageObject();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#<init>(Lorg/adl/testsuite/rte/lms/util/Command;)V
  private init$Command(command: Command | null): void {
    this.init$SObject("", command);
  }
  static new$Command(command: Command | null): LMSMessageObject {
    const o = new LMSMessageObject();
    o.init$Command(command);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#<init>(Lorg/adl/testsuite/rte/lms/util/Results;)V
  private init$Results(results: Results | null): void {
    this.init$SObject("", results);
  }
  static new$Results(results: Results | null): LMSMessageObject {
    const o = new LMSMessageObject();
    o.init$Results(results);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#getFunction()Ljava/lang/String;
  getFunction(): string | null {
    return this.mFunction;
  }

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#getTimestamp()J
  getTimestamp(): bigint {
    return this.mTimestamp;
  }

  // @port java:org.adl.testsuite.rte.lms.comm.LMSMessageObject#getValue()Ljava/lang/Object;
  getValue(): unknown {
    return this.mValue;
  }
}

registerClass(LMSMessageObject);
