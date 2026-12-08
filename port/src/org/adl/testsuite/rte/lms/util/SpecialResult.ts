// @port java:org.adl.testsuite.rte.lms.util.SpecialResult
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/util/SpecialResult.java (Vineflower
// agrees). A Result that also keeps a list of strings (Command fills it with the names an API call returned).
// Its constructor's super() is Result(), so the value and the error code start as "", then the list is made.
//
// Kept as the original has them: getObj(n) casts the element to String (only an element put into the private
// list some other way, as the oracle scenario does, can fail it); a null name is kept and found by contains(null); an index outside the list fails as
// ArrayList.get does. Serializable in the original; Java serialization is not translated.
import { Result } from "./Result.ts";
import { JavaArrayList } from "../../../../../../java/collections.ts";
import { deref, javaCheckCast } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

const isString = (v: unknown): v is string => typeof v === "string";

export class SpecialResult extends Result {
  static override readonly $javaName: string = "org.adl.testsuite.rte.lms.util.SpecialResult";

  // @port java:org.adl.testsuite.rte.lms.util.SpecialResult#mObjs:Ljava/util/List;
  private mObjs: JavaArrayList<unknown> | null = null;

  // @port java:org.adl.testsuite.rte.lms.util.SpecialResult#<init>()V
  protected override init$(): void {
    super.init$();
    this.mObjs = JavaArrayList.new$<unknown>();
  }
  static override new$(): SpecialResult {
    const o = new SpecialResult();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.SpecialResult#getCount()I
  getCount(): number {
    return deref(this.mObjs).size();
  }

  // @port java:org.adl.testsuite.rte.lms.util.SpecialResult#addObj(Ljava/lang/String;)V
  addObj(string: string | null): void {
    deref(this.mObjs).add(string);
  }

  // @port java:org.adl.testsuite.rte.lms.util.SpecialResult#getObj(I)Ljava/lang/String;
  getObj(n: number): string | null {
    return javaCheckCast(deref(this.mObjs).get(n), isString, "java.lang.String");
  }

  // @port java:org.adl.testsuite.rte.lms.util.SpecialResult#contains(Ljava/lang/String;)Z
  contains(string: string | null): boolean {
    return deref(this.mObjs).contains(string);
  }
}

registerClass(SpecialResult);
