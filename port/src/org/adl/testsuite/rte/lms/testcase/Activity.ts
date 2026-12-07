// @port java:org.adl.testsuite.rte.lms.testcase.Activity
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/testcase/Activity.java (Vineflower's
// text is the same). One activity of an LMS test case: its name, the keys of its UI questions and answers, its
// command keys and the instructions shown to the user. Serializable in the original (test cases are saved and
// loaded): src/java/ObjectInputStream.ts reads LMSTestCases.obj into this class by its field names (no
// constructor runs).
//
// The field initializers run in both constructors before their bodies: "" for each string and a new
// ArrayList for the command keys; the five-argument constructor then sets each field as given, null included.
// Kept as the original has it: getCommandsKey on a null list is a NullPointerException, and it returns the
// list's own iterator, so the list the constructor was given is read live.
import { JavaArrayList } from "../../../../../../java/collections.ts";
import type { JavaIterator } from "../../../../../../java/collections.ts";
import { deref } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

/** java.util.List, as far as Activity uses it: iterator(). */
interface ActivityCommandList {
  iterator(): JavaIterator<unknown>;
}

export class Activity {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.testcase.Activity";

  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#mName:Ljava/lang/String;
  private mName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#mUIQuestionsKey:Ljava/lang/String;
  private mUIQuestionsKey: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#mUIAnswers:Ljava/lang/String;
  private mUIAnswers: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#mCommandsKey:Ljava/util/List;
  private mCommandsKey: ActivityCommandList | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#mCurrentUserInstructions:Ljava/lang/String;
  private mCurrentUserInstructions: string | null = null;

  private fields(): void {
    this.mName = "";
    this.mUIQuestionsKey = "";
    this.mUIAnswers = "";
    this.mCommandsKey = JavaArrayList.new$<unknown>();
    this.mCurrentUserInstructions = "";
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.fields();
  }
  static new$(): Activity {
    const o = new Activity();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/util/List;Ljava/lang/String;)V
  private init$SSSOS(string: string | null, string2: string | null, string3: string | null, list: ActivityCommandList | null, string4: string | null): void {
    // super(): java.lang.Object
    this.fields();
    this.mName = string;
    this.mUIQuestionsKey = string2;
    this.mUIAnswers = string3;
    this.mCommandsKey = list;
    this.mCurrentUserInstructions = string4;
  }
  static new$SSSOS(string: string | null, string2: string | null, string3: string | null, list: ActivityCommandList | null, string4: string | null): Activity {
    const o = new Activity();
    o.init$SSSOS(string, string2, string3, list, string4);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#getName()Ljava/lang/String;
  getName(): string | null {
    return this.mName;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#getUIQuestionsKey()Ljava/lang/String;
  getUIQuestionsKey(): string | null {
    return this.mUIQuestionsKey;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#getUIAnswers()Ljava/lang/String;
  getUIAnswers(): string | null {
    return this.mUIAnswers;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#getCommandsKey()Ljava/util/Iterator;
  getCommandsKey(): JavaIterator<unknown> {
    const iterator = deref(this.mCommandsKey).iterator();
    return iterator;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.Activity#getCurrentUserInstructions()Ljava/lang/String;
  getCurrentUserInstructions(): string | null {
    return this.mCurrentUserInstructions;
  }
}

registerClass(Activity);
