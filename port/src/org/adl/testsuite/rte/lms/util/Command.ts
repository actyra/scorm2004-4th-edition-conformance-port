// @port java:org.adl.testsuite.rte.lms.util.Command
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/util/Command.java (Vineflower agrees
// apart from local names and layout). One step of an LMS test: a list of API commands and their parameters,
// run against the page's JavaScript through a JSObject; each command's value and the error code after it come
// back as a Result.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/command.json):
// - evaluate reuses one String[2] for every call: the command gets (param, value), then the same array,
//   cleared, goes to doGetLastError.
// - A param holding "-1" anywhere (after parseForIndex) gives a FailedResult with no call at all, so a
//   value such as "-10" does too; the id it names is cut between the first and last '&', which throws when
//   the param has only one.
// - parseForIndex splits on '&' and reads three parts, so "data&x" throws ArrayIndexOutOfBoundsException;
//   it looks ids up only once a JSObject is set (by evaluate). The index it finds stays in mObjIndex for
//   every later Result of the command list, as nothing resets it.
// - Params are read only when there are some, and then one per command: fewer params than commands throws
//   IndexOutOfBoundsException.
// - With a null JSObject, evaluate prints each command and its two args to System.out instead, and skips
//   compareObjIds. findObjective and findData take a count that does not parse as 0; compareObjIds does not
//   catch it.
import { JavaArrayList } from "../../../../../../java/collections.ts";
import type { JavaIterator } from "../../../../../../java/collections.ts";
import type { JSObject } from "../../../../../../java/JSObject.ts";
import { javaSplit } from "../../../../../../java/regex.ts";
import { at, caught, deref, javaStringValueOf, javaSubstring, parseJavaInt } from "../../../../../../java/runtime.ts";
import { System } from "../../../../../../java/system.ts";
import { registerClass } from "../../../../../../java/classes.ts";
import { FailedResult } from "./FailedResult.ts";
import { Result } from "./Result.ts";
import { Results } from "./Results.ts";
import { SpecialResult } from "./SpecialResult.ts";

export class Command {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.Command";

  // @port java:org.adl.testsuite.rte.lms.util.Command#LMS_RETURNED:Ljava/lang/String;
  private static readonly LMS_RETURNED: string = "lmsReturned";
  // @port java:org.adl.testsuite.rte.lms.util.Command#mJSObject:Lnetscape/javascript/JSObject;
  private mJSObject: JSObject | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.Command#mCommands:Ljava/util/List;
  private mCommands: JavaArrayList<unknown> | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.Command#mParams:Ljava/util/List;
  private mParams: JavaArrayList<unknown> | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.Command#mObjIndex:I
  private mObjIndex: number = 0;

  // @port java:org.adl.testsuite.rte.lms.util.Command#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.mCommands = JavaArrayList.new$<unknown>();
    this.mParams = JavaArrayList.new$<unknown>();
    this.mObjIndex = 0;
  }
  static new$(): Command {
    const o = new Command();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#addCommand(Ljava/lang/String;)V
  addCommand(string: string | null): void {
    deref(this.mCommands).add(string);
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#addParams(Ljava/lang/String;)V
  addParams(string: string | null): void {
    deref(this.mParams).add(string);
  }

  /** Object.toString() of a list element: String.valueOf of the element, which a null fails. */
  private static text(o: unknown): string {
    return javaStringValueOf(deref(o));
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#evaluate(Lnetscape/javascript/JSObject;)Lorg/adl/testsuite/rte/lms/util/Results;
  evaluate(jSObject: JSObject | null): Results {
    let bl = false;
    const results = Results.new$();
    this.mJSObject = jSObject;
    bl = this.mJSObject === null;
    const objectArray: (string | null)[] = [null, null];
    for (let i = 0; i < deref(this.mCommands).size(); ++i) {
      let n: number;
      for (n = 0; n < objectArray.length; ++n) {
        objectArray[n] = "";
      }
      if (deref(this.mParams).size() !== 0) {
        if (Command.text(deref(this.mParams).get(i)).indexOf("!") > -1) {
          objectArray[0] = this.parseForIndex(javaSubstring(Command.text(deref(this.mParams).get(i)), 0, Command.text(deref(this.mParams).get(i)).indexOf("!")));
          objectArray[1] = Command.text(deref(this.mParams).get(i)).indexOf("!") === Command.text(deref(this.mParams).get(i)).length - 1 ? "" : javaSubstring(Command.text(deref(this.mParams).get(i)), Command.text(deref(this.mParams).get(i)).indexOf("!") + 1, Command.text(deref(this.mParams).get(i)).length);
        } else {
          objectArray[0] = this.parseForIndex(Command.text(deref(this.mParams).get(i)));
        }
      }
      if (Command.text(deref(this.mCommands).get(i)) === "compareObjIds") {
        if (bl) continue;
        results.addResult(this.compareObjIds());
        continue;
      }
      if (!bl) {
        if (deref(objectArray[0]).indexOf("-1") > -1) { // (String): site C24
          const string = this.extractObjectiveId(Command.text(deref(this.mParams).get(i)));
          results.addResult(FailedResult.new$S("Attempted to access an objective with the id \"" + string + "\" but \"" + string + "\" was not found."));
          continue;
        }
        deref(this.mJSObject).call(Command.text(deref(this.mCommands).get(i)), objectArray);
        const string = Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED));
        for (let j = 0; j < objectArray.length; ++j) {
          objectArray[j] = "";
        }
        deref(this.mJSObject).call("doGetLastError", objectArray);
        const string2 = Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED));
        results.addResult(Result.new$SSI(string, string2, this.mObjIndex));
        continue;
      }
      System.out.println("jscall: " + Command.text(deref(this.mCommands).get(i)));
      for (n = 0; n < objectArray.length; ++n) {
        System.out.println("arg " + n + ": " + objectArray[n]); // (String): site C24
      }
    }
    return results;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#extractObjectiveId(Ljava/lang/String;)Ljava/lang/String;
  private extractObjectiveId(string: string): string {
    if (string.indexOf("&") > -1) {
      return javaSubstring(string, string.indexOf("&") + 1, string.lastIndexOf("&"));
    }
    return "";
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#parseForIndex(Ljava/lang/String;)Ljava/lang/String;
  parseForIndex(string: string | null): string | null {
    if (this.mJSObject !== null && deref(string).indexOf("&") !== -1) {
      const stringArray = javaSplit(string, "&");
      if (at(stringArray, 0).indexOf("data") !== -1) {
        return at(stringArray, 0) + this.findData(at(stringArray, 1)) + at(stringArray, 2);
      }
      if (at(stringArray, 0).indexOf("objective") !== -1) {
        return at(stringArray, 0) + this.findObjective(at(stringArray, 1)) + at(stringArray, 2);
      }
    }
    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#findObjective(Ljava/lang/String;)Ljava/lang/String;
  private findObjective(string: string): string {
    let string2 = "";
    const objectArray: string[] = ["cmi.objectives._count"];
    deref(this.mJSObject).call("doGetValue", objectArray);
    let n = 0;
    try {
      n = parseJavaInt(Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED)));
    } catch ($e) {
      caught($e, "Exception");
    }
    let n2 = -1;
    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["cmi.objectives." + i + ".id"];
      deref(this.mJSObject).call("doGetValue", objectArray2);
      const string3 = Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED));
      if (!(string3 === string)) continue;
      n2 = i;
      break;
    }
    this.mObjIndex = n2;
    string2 = "" + n2;
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#findData(Ljava/lang/String;)Ljava/lang/String;
  private findData(string: string): string {
    let string2 = "";
    const objectArray: string[] = ["adl.data._count"];
    deref(this.mJSObject).call("doGetValue", objectArray);
    let n = 0;
    try {
      n = parseJavaInt(Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED)));
    } catch ($e) {
      caught($e, "Exception");
    }
    let n2 = -1;
    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["adl.data." + i + ".id"];
      deref(this.mJSObject).call("doGetValue", objectArray2);
      const string3 = Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED));
      if (!(string3 === string)) continue;
      n2 = i;
      break;
    }
    this.mObjIndex = n2;
    string2 = "" + n2;
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#compareObjIds()Lorg/adl/testsuite/rte/lms/util/Result;
  private compareObjIds(): Result {
    const specialResult = SpecialResult.new$();
    let string = "cmi.objectives._count";
    const objectArray: string[] = [string];
    deref(this.mJSObject).call("doGetValue", objectArray);
    const string2 = Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED));
    const n = parseJavaInt(string2);
    for (let i = 0; i < n; ++i) {
      string = "cmi.objectives." + i + ".id";
      const objectArray2: string[] = [string];
      deref(this.mJSObject).call("doGetValue", objectArray2);
      const string3 = Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED));
      specialResult.addObj(string3);
    }
    return specialResult;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#commandIterator()Ljava/util/Iterator;
  commandIterator(): JavaIterator<unknown> {
    return deref(this.mCommands).iterator();
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#getCommList()Ljava/util/List;
  getCommList(): JavaArrayList<unknown> | null {
    return this.mCommands;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#getParamList()Ljava/util/List;
  getParamList(): JavaArrayList<unknown> | null {
    return this.mParams;
  }
}

registerClass(Command);
