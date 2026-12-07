// @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData
// Translated from port/decompiled/cfr/ContentPackageTest/org/adl/testsuite/contentpackage/util/validator/MetadataData.java.
// What the content package validator knows of one metadata record: its application profile type, its location,
// its identifier and, for inline metadata, the root LOM node (stored, never called). The field initializers run
// in the constructor, in declaration order: the profile type and location start as "", the node and identifier
// as null.
import type { W3CNode } from "../../../../../../java/dom.ts";
import { registerClass } from "../../../../../../java/classes.ts";

export class MetadataData {
  static readonly $javaName: string = "org.adl.testsuite.contentpackage.util.validator.MetadataData";

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#mApplicationProfileType:Ljava/lang/String;
  private mApplicationProfileType: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#mRootLOMNode:Lorg/w3c/dom/Node;
  private mRootLOMNode: W3CNode | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#mLocation:Ljava/lang/String;
  private mLocation: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#mIdentifier:Ljava/lang/String;
  private mIdentifier: string | null = null;

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.mApplicationProfileType = "";
    this.mLocation = "";
  }
  static new$(): MetadataData {
    const o = new MetadataData();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#getApplicationProfileType()Ljava/lang/String;
  getApplicationProfileType(): string | null {
    return this.mApplicationProfileType;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#getLocation()Ljava/lang/String;
  getLocation(): string | null {
    return this.mLocation;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#getRootLOMNode()Lorg/w3c/dom/Node;
  getRootLOMNode(): W3CNode | null {
    return this.mRootLOMNode;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#getIdentifier()Ljava/lang/String;
  getIdentifier(): string | null {
    return this.mIdentifier;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#isInlineMetadata()Z
  isInlineMetadata(): boolean {
    let bl = true;
    if (this.getRootLOMNode() === null) {
      bl = false;
    }
    return bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#setApplicationProfileType(Ljava/lang/String;)V
  setApplicationProfileType(string: string | null): void {
    this.mApplicationProfileType = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#setLocation(Ljava/lang/String;)V
  setLocation(string: string | null): void {
    this.mLocation = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#setRootLOMNode(Lorg/w3c/dom/Node;)V
  setRootLOMNode(node: W3CNode | null): void {
    this.mRootLOMNode = node;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.MetadataData#setIdentifier(Ljava/lang/String;)V
  setIdentifier(string: string | null): void {
    this.mIdentifier = string;
  }
}

registerClass(MetadataData);
