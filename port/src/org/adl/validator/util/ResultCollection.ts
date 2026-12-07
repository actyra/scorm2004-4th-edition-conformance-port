// @port java:org.adl.validator.util.ResultCollection
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/util/ResultCollection.java (Vineflower
// agrees). The package checkers' results, in the order they were added. Kept as the original has them:
// getPackageResult() returns the first result whose checker name equals the one asked for, and otherwise a
// new, empty Result (a different object on every call); a result with no name (a Result's name starts null)
// met before a match is a NullPointerException. isAllCheckerPassed() stops at the first result that did not
// pass, so a null result after it is never read.
import { Result } from "./Result.ts";
import { JavaArrayList } from "../../../../java/collections.ts";
import { deref, javaCheckCast } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

const isResult = (v: unknown): v is Result => v instanceof Result;
const RESULT = "org.adl.validator.util.Result";

export class ResultCollection {
  static readonly $javaName: string = "org.adl.validator.util.ResultCollection";

  // @port java:org.adl.validator.util.ResultCollection#mPackageResultsCollection:Ljava/util/List;
  private mPackageResultsCollection: JavaArrayList<unknown> | null = null;

  // @port java:org.adl.validator.util.ResultCollection#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mPackageResultsCollection = JavaArrayList.new$<unknown>();
  }
  static new$(): ResultCollection {
    const o = new ResultCollection();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.util.ResultCollection#getPackageResultsCollection()Ljava/util/List;
  getPackageResultsCollection(): JavaArrayList<unknown> | null {
    return this.mPackageResultsCollection;
  }

  // @port java:org.adl.validator.util.ResultCollection#getPackageResult(Ljava/lang/String;)Lorg/adl/validator/util/Result;
  getPackageResult(string: string | null): Result | null {
    let result: Result | null = Result.new$();
    for (let i = 0; i < deref(this.mPackageResultsCollection).size(); ++i) {
      const result2 = javaCheckCast(deref(this.mPackageResultsCollection).get(i), isResult, RESULT);
      if (!(deref(deref(result2).getPackageCheckerName()) === string)) continue;
      result = result2;
      break;
    }
    return result;
  }

  // @port java:org.adl.validator.util.ResultCollection#addPackageResult(Lorg/adl/validator/util/Result;)V
  addPackageResult(result: Result | null): void {
    deref(this.mPackageResultsCollection).add(result);
  }

  // @port java:org.adl.validator.util.ResultCollection#isAllCheckerPassed()Z
  isAllCheckerPassed(): boolean {
    let bl = true;
    for (let i = 0; i < deref(this.mPackageResultsCollection).size(); ++i) {
      if (deref(javaCheckCast(deref(this.mPackageResultsCollection).get(i), isResult, RESULT)).isPackageCheckerPassed()) continue;
      bl = false;
      break;
    }
    return bl;
  }
}

registerClass(ResultCollection);
