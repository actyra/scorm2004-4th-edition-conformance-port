// @port java:org.adl.testsuite.rte.lms.util.Results
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/util/Results.java (Vineflower
// agrees). The results of an LMS test's API calls, in the order they were added. The list is package-private
// in the original and public here, as Result's fields are. Kept as the original has them: getResults() hands
// out the list itself; getResultsValue() and getResultsErrorCode() read the last result, so on an empty list
// they ask ArrayList for index -1 (ArrayIndexOutOfBoundsException "-1"), and on a null result they are a
// NullPointerException. Serializable in the original; Java serialization is not translated.
import { Result } from "./Result.ts";
import { JavaArrayList } from "../../../../../../java/collections.ts";
import type { JavaIterator } from "../../../../../../java/collections.ts";
import { deref, javaCheckCast } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

const isResult = (v: unknown): v is Result => v instanceof Result;
const RESULT = "org.adl.testsuite.rte.lms.util.Result";

export class Results {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.Results";

  // @port java:org.adl.testsuite.rte.lms.util.Results#mResults:Ljava/util/List;
  mResults: JavaArrayList<unknown> | null = null;

  // @port java:org.adl.testsuite.rte.lms.util.Results#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mResults = JavaArrayList.new$<unknown>();
  }
  static new$(): Results {
    const o = new Results();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Results#addResult(Lorg/adl/testsuite/rte/lms/util/Result;)V
  addResult(result: Result | null): void {
    deref(this.mResults).add(result);
  }

  // @port java:org.adl.testsuite.rte.lms.util.Results#iterator()Ljava/util/Iterator;
  iterator(): JavaIterator<unknown> {
    return deref(this.mResults).iterator();
  }

  // @port java:org.adl.testsuite.rte.lms.util.Results#getResults()Ljava/util/List;
  getResults(): JavaArrayList<unknown> | null {
    return this.mResults;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Results#getResult(I)Lorg/adl/testsuite/rte/lms/util/Result;
  getResult(n: number): Result | null {
    return javaCheckCast(deref(this.mResults).get(n), isResult, RESULT);
  }

  // @port java:org.adl.testsuite.rte.lms.util.Results#getResultsValue()Ljava/lang/String;
  getResultsValue$(): string | null {
    return deref(javaCheckCast(deref(this.mResults).get(deref(this.mResults).size() - 1), isResult, RESULT)).getValue();
  }

  // @port java:org.adl.testsuite.rte.lms.util.Results#getResultsValue(I)Ljava/lang/String;
  getResultsValue$I(n: number): string | null {
    return deref(javaCheckCast(deref(this.mResults).get(n), isResult, RESULT)).getValue();
  }

  // @port java:org.adl.testsuite.rte.lms.util.Results#getResultsErrorCode()Ljava/lang/String;
  getResultsErrorCode$(): string | null {
    return deref(javaCheckCast(deref(this.mResults).get(deref(this.mResults).size() - 1), isResult, RESULT)).getErrorCode();
  }

  // @port java:org.adl.testsuite.rte.lms.util.Results#getResultsErrorCode(I)Ljava/lang/String;
  getResultsErrorCode$I(n: number): string | null {
    return deref(javaCheckCast(deref(this.mResults).get(n), isResult, RESULT)).getErrorCode();
  }
}

registerClass(Results);
