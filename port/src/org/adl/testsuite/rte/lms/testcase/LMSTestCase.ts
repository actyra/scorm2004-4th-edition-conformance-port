// @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/testcase/LMSTestCase.java (Vineflower
// agrees). One LMS test case: its instructions, read by key from a map, and its activities, walked in order.
// Kept as the original has them:
// - getCurrentUserInstructions() returns the current activity's instructions and then moves to the next
//   activity. Past the last one the test case is done and the current activity is a new, empty Activity
//   (every name and key "", an empty command list); each later call makes another.
// - getKey() reads the map twice and gives "" for a missing key; a value that is not a String is a
//   ClassCastException.
// - The no-argument constructor leaves the map and the list null: every instructions getter, and
//   resetState() (after it has set the index to 0), is then a NullPointerException, as is every activity
//   getter, since no activity was taken.
// - The index is an int: one step past Integer.MAX_VALUE wraps to a negative index, which counts as done.
// Serializable in the original: LMSInfo reads the test cases from the serialized LMSTestCases.obj, which
// src/java/ObjectInputStream.ts reads into this class by its field names (no constructor runs).
import { Activity } from "./Activity.ts";
import type { JavaIterator } from "../../../../../../java/collections.ts";
import { deref, javaCheckCast } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

/** java.util.Map as this class uses it (get). */
interface LMSTestCaseMap {
  get(key: string | null): unknown;
}
/** java.util.List as this class uses it (size, get). */
interface LMSTestCaseList {
  size(): number;
  get(index: number): unknown;
}

const isActivity = (v: unknown): v is Activity => v instanceof Activity;
const isString = (v: unknown): v is string => typeof v === "string";

export class LMSTestCase {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.testcase.LMSTestCase";

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#mAct:Lorg/adl/testsuite/rte/lms/testcase/Activity;
  private mAct: Activity | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#mDone:Z
  private mDone: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#mName:Ljava/lang/String;
  private mName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#mActivities:Ljava/util/List;
  private mActivities: LMSTestCaseList | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#mInstructionsKey:Ljava/util/Map;
  private mInstructionsKey: LMSTestCaseMap | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#mIndex:I
  private mIndex: number = 0;

  /** The field initializers, which javac puts at the start of every constructor. */
  private fields(): void {
    this.mDone = false;
    this.mName = "";
    this.mIndex = -1;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.fields();
  }
  static new$(): LMSTestCase {
    const o = new LMSTestCase();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#<init>(Ljava/lang/String;Ljava/util/Map;Ljava/util/List;)V
  private init$SOO(string: string | null, map: LMSTestCaseMap | null, list: LMSTestCaseList | null): void {
    // super(): java.lang.Object
    this.fields();
    this.mName = string;
    this.mInstructionsKey = map;
    this.mActivities = list;
    this.nextActivity();
  }
  static new$SOO(string: string | null, map: LMSTestCaseMap | null, list: LMSTestCaseList | null): LMSTestCase {
    const o = new LMSTestCase();
    o.init$SOO(string, map, list);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getName()Ljava/lang/String;
  getName(): string | null {
    return this.mName;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getInstructionsUIR()Ljava/lang/String;
  getInstructionsUIR(): string | null {
    return this.getKey("UserInterAct");
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getInstructionsStart()Ljava/lang/String;
  getInstructionsStart(): string | null {
    return this.getKey("start");
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getInstructionsPurpose()Ljava/lang/String;
  getInstructionsPurpose(): string | null {
    return this.getKey("purpose");
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getInstructionsRTDInit()Ljava/lang/String;
  getInstructionsRTDInit(): string | null {
    return this.getKey("RTDInit");
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getInstructionsSeqInfo()Ljava/lang/String;
  getInstructionsSeqInfo(): string | null {
    return this.getKey("seqInfo");
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getInstructionsTestType()Ljava/lang/String;
  getInstructionsTestType(): string | null {
    return this.getKey("TT");
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getInstructionsEnd()Ljava/lang/String;
  getInstructionsEnd(): string | null {
    return this.getKey("end");
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getActivityName()Ljava/lang/String;
  getActivityName(): string | null {
    return deref(this.mAct).getName();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getUIQuestionsKey()Ljava/lang/String;
  getUIQuestionsKey(): string | null {
    return deref(this.mAct).getUIQuestionsKey();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getCommandsKey()Ljava/util/Iterator;
  getCommandsKey(): JavaIterator<unknown> | null {
    return deref(this.mAct).getCommandsKey();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getCurrentUserInstructions()Ljava/lang/String;
  getCurrentUserInstructions(): string | null {
    const string = deref(this.mAct).getCurrentUserInstructions();
    this.nextActivity();
    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getUIAnswers()Ljava/lang/String;
  getUIAnswers(): string | null {
    return deref(this.mAct).getUIAnswers();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#nextActivity()V
  protected nextActivity(): void {
    this.mIndex = (this.mIndex + 1) | 0;
    if (this.mIndex < 0 || this.mIndex >= deref(this.mActivities).size()) {
      this.mDone = true;
      this.mAct = Activity.new$();
    } else {
      this.mAct = javaCheckCast(deref(this.mActivities).get(this.mIndex), isActivity, "org.adl.testsuite.rte.lms.testcase.Activity");
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#resetState()V
  resetState(): void {
    this.mIndex = -1;
    this.mDone = false;
    this.nextActivity();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#getKey(Ljava/lang/String;)Ljava/lang/String;
  getKey(string: string | null): string | null {
    let string2: string | null = "";
    string2 = javaCheckCast(deref(this.mInstructionsKey).get(string), isString, "java.lang.String") === null ? "" : javaCheckCast(deref(this.mInstructionsKey).get(string), isString, "java.lang.String");
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#isDone()Z
  isDone(): boolean {
    return this.mDone;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#setIsDone()V
  setIsDone(): void {
    this.mDone = true;
  }
}

registerClass(LMSTestCase);
