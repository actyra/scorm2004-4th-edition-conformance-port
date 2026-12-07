// @port java:org.adl.validator.util.CheckerStateData
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/util/CheckerStateData.java (Vineflower
// agrees apart from local names and layout). The validator's shared state: a singleton map of named values,
// with names that may be reserved so they cannot be set.
//
// Kept as the original has them: setObject answers whether the name was absent or held null (put's previous
// value is null either way); a null name can be set, and getValueKeys then fails on its toString() with
// NullPointerException; the names come back in HashMap's iteration order (src/java/collections.ts
// JavaHashLayout); clearCollection drops the singleton only, so an instance already held keeps its map.
import { JavaArrayList, JavaHashMap } from "../../../../java/collections.ts";
import { deref } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class CheckerStateData {
  static readonly $javaName: string = "org.adl.validator.util.CheckerStateData";

  // @port java:org.adl.validator.util.CheckerStateData#instance:Lorg/adl/validator/util/CheckerStateData;
  private static instance: CheckerStateData | null = null;
  // @port java:org.adl.validator.util.CheckerStateData#mObjectMap:Ljava/util/Map;
  private mObjectMap: JavaHashMap<string | null, unknown> | null = null;
  // @port java:org.adl.validator.util.CheckerStateData#mReservedKeyNames:Ljava/util/List;
  private mReservedKeyNames: JavaArrayList<string | null> | null = null;

  // @port java:org.adl.validator.util.CheckerStateData#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mObjectMap = JavaHashMap.new$() as JavaHashMap<string | null, unknown>;
    this.mReservedKeyNames = JavaArrayList.new$<string | null>();
  }
  private static new$(): CheckerStateData {
    const o = new CheckerStateData();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.util.CheckerStateData#getInstance()Lorg/adl/validator/util/CheckerStateData;
  static getInstance(): CheckerStateData {
    if (CheckerStateData.instance === null) {
      CheckerStateData.instance = CheckerStateData.new$();
    }
    return CheckerStateData.instance;
  }

  // @port java:org.adl.validator.util.CheckerStateData#setObject(Ljava/lang/String;Ljava/lang/Object;)Z
  setObject(string: string | null, object: unknown): boolean {
    if (!deref(this.mReservedKeyNames).contains(string)) {
      return deref(this.mObjectMap).put(string, object) === null;
    }
    return false;
  }

  // @port java:org.adl.validator.util.CheckerStateData#getValueKeys()Ljava/util/List;
  getValueKeys(): JavaArrayList<string> {
    const arrayList = JavaArrayList.new$<string>();
    const iterator = deref(this.mObjectMap).keySet().iterator();
    while (iterator.hasNext()) {
      const string = deref(iterator.next());
      arrayList.add(string);
    }
    return arrayList;
  }

  // @port java:org.adl.validator.util.CheckerStateData#getObjectValue(Ljava/lang/String;)Ljava/lang/Object;
  getObjectValue(string: string | null): unknown {
    return deref(this.mObjectMap).get(string);
  }

  // @port java:org.adl.validator.util.CheckerStateData#addReservedKey(Ljava/lang/String;)Z
  addReservedKey(string: string | null): boolean {
    if (!deref(this.mReservedKeyNames).contains(string)) {
      return deref(this.mReservedKeyNames).add(string);
    }
    return false;
  }

  // @port java:org.adl.validator.util.CheckerStateData#clearCollection()V
  clearCollection(): void {
    CheckerStateData.instance = null;
  }
}

registerClass(CheckerStateData);
