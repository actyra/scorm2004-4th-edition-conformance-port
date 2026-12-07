// @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo
// Translated from port/decompiled/vineflower/ContentPackageTest/org/adl/testsuite/contentpackage/util/validator/LaunchInfo.java
// (CFR's text is the same apart from local names), with its inner class LaunchInfo$LaunchItem (it keeps its
// LaunchInfo in this$0). javap -c -p of both classes in ContentPackageTest.jar read beside it on 2026-12-07:
// addSCO splits before the LaunchItem constructor runs; the for-each loops are List.iterator, hasNext,
// next and a checkcast to LaunchItem (the list holds nothing else).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/launch-info.json):
// - addSCO stores as the location only the text before the first "." of its second argument, so
//   getLaunchLine gives a name without its extension; a location with no text before a "." ("", ".htm")
//   is stored as "" ("".split gives [""]); one made only of dots ("...") throws
//   ArrayIndexOutOfBoundsException (split drops the trailing empty strings and leaves none).
// - getResourceID compares the decoded location (decodeHandler, UTF-16) with its argument, so a "%" in a
//   location that is not followed by two hex digits throws out of it.
// - clearCollection only forgets the shared instance: the instance a caller still holds keeps its list.
import { registerClass } from "../../../../../../java/classes.ts";
import { JavaArrayList } from "../../../../../../java/collections.ts";
import { at, deref } from "../../../../../../java/runtime.ts";
import { javaSplit } from "../../../../../../java/regex.ts";
import { decodeHandler } from "../../../../util/decode/decodeHandler.ts";

export class LaunchInfo {
  static readonly $javaName: string = "org.adl.testsuite.contentpackage.util.validator.LaunchInfo";

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#instance:Lorg/adl/testsuite/contentpackage/util/validator/LaunchInfo;
  private static instance: LaunchInfo | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#mSCOList:Ljava/util/List;
  private mSCOList: JavaArrayList<LaunchInfo$LaunchItem> | null = null;

  // No @port tag: the class has no <clinit> (instance starts at the JVM default). This restores the default,
  // as a fresh class loader would (translation-conventions.md section 3, Static initializers).
  static $clinit(): void {
    LaunchInfo.instance = null;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mSCOList = JavaArrayList.new$<LaunchInfo$LaunchItem>();
  }
  private static new$(): LaunchInfo {
    const o = new LaunchInfo();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#getInstance()Lorg/adl/testsuite/contentpackage/util/validator/LaunchInfo;
  static getInstance(): LaunchInfo {
    if (LaunchInfo.instance === null) {
      LaunchInfo.instance = LaunchInfo.new$();
    }

    return LaunchInfo.instance;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#getSCOList()Ljava/util/List;
  getSCOList(): JavaArrayList<LaunchInfo$LaunchItem> | null {
    return this.mSCOList;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#addSCO(Ljava/lang/String;Ljava/lang/String;)Z
  addSCO(var1: string | null, var2: string | null): boolean {
    return deref(this.mSCOList).add(LaunchInfo$LaunchItem.new$OSS(this, var1, at(javaSplit(var2, "[.]"), 0)));
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#getResourceID(Ljava/lang/String;)Ljava/lang/String;
  getResourceID(var1: string | null): string | null {
    for (const it = deref(this.mSCOList).iterator(); it.hasNext(); ) {
      const var3 = it.next();
      const var4 = decodeHandler.new$SS(var3.getLocation(), "UTF-16");
      var4.decodeName();
      if (deref(var4.getDecodedFileName()) === var1) {
        return var3.getResourceID();
      }
    }

    return "";
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#getLaunchLine(Ljava/lang/String;)Ljava/lang/String;
  getLaunchLine(var1: string | null): string | null {
    for (const it = deref(this.mSCOList).iterator(); it.hasNext(); ) {
      const var3 = it.next();
      if (deref(var3.getResourceID()) === var1) {
        return var3.getLocation();
      }
    }

    return "";
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo#clearCollection()V
  clearCollection(): void {
    LaunchInfo.instance = null;
  }
}

// @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo$LaunchItem
export class LaunchInfo$LaunchItem {
  static readonly $javaName: string = "org.adl.testsuite.contentpackage.util.validator.LaunchInfo$LaunchItem";

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo$LaunchItem#mResourceID:Ljava/lang/String;
  private mResourceID: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo$LaunchItem#mLocation:Ljava/lang/String;
  private mLocation: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo$LaunchItem#this$0:Lorg/adl/testsuite/contentpackage/util/validator/LaunchInfo;
  private this$0: LaunchInfo | null = null;

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo$LaunchItem#<init>(Lorg/adl/testsuite/contentpackage/util/validator/LaunchInfo;Ljava/lang/String;Ljava/lang/String;)V
  protected init$OSS(this$0: LaunchInfo, var2: string | null, var3: string | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object
    this.mResourceID = "";
    this.mLocation = "";
    this.mResourceID = var2;
    this.mLocation = var3;
  }
  static new$OSS(this$0: LaunchInfo, var2: string | null, var3: string | null): LaunchInfo$LaunchItem {
    const o = new LaunchInfo$LaunchItem();
    o.init$OSS(this$0, var2, var3);
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo$LaunchItem#getResourceID()Ljava/lang/String;
  getResourceID(): string | null {
    return this.mResourceID;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchInfo$LaunchItem#getLocation()Ljava/lang/String;
  getLocation(): string | null {
    return this.mLocation;
  }
}

registerClass(LaunchInfo);
registerClass(LaunchInfo$LaunchItem);
