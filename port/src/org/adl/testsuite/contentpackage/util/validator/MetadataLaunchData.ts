// @port java:org.adl.testsuite.contentpackage.util.validator.MetadataLaunchData
// Translated from port/decompiled/cfr/ContentPackageTest/org/adl/testsuite/contentpackage/util/validator/MetadataLaunchData.java
// (Vineflower agrees apart from local names and layout). MetadataData with a set of identifiers, listed
// joined by ", ".
//
// Kept as the original has them: the constructor sets the location to "" again after MetadataData() did; the
// identifiers come out in HashSet's iteration order (src/java/collections.ts JavaHashLayout), not the order
// they were added; a null identifier is kept and fails getIdentifiers on its toString() with
// NullPointerException.
import { MetadataData } from "./MetadataData.ts";
import { JavaHashSet } from "../../../../../../java/collections.ts";
import { deref } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

export class MetadataLaunchData extends MetadataData {
  static override readonly $javaName: string = "org.adl.testsuite.contentpackage.util.validator.MetadataLaunchData";

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataLaunchData#mIdentifiers:Ljava/util/Set;
  private mIdentifiers: JavaHashSet | null = null;

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataLaunchData#<init>()V
  protected override init$(): void {
    super.init$();
    this.mIdentifiers = JavaHashSet.new$();
    super.setLocation("");
  }
  static override new$(): MetadataLaunchData {
    const o = new MetadataLaunchData();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataLaunchData#getIdentifiers()Ljava/lang/String;
  getIdentifiers(): string {
    const iterator = deref(this.mIdentifiers).iterator();
    let string = "";
    let string2 = "";
    while (iterator.hasNext()) {
      string2 = deref(iterator.next());
      if (iterator.hasNext()) {
        string = string + string2 + ", ";
        continue;
      }
      string = string + string2;
    }
    return string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataLaunchData#addIdentifier(Ljava/lang/String;)V
  addIdentifier(string: string | null): void {
    deref(this.mIdentifiers).add(string);
  }
}

registerClass(MetadataLaunchData);
