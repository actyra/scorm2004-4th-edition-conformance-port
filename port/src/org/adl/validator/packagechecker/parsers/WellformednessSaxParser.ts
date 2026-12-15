// @port java:org.adl.validator.packagechecker.parsers.WellformednessSaxParser
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/parsers/WellformednessSaxParser.java
// (Vineflower agrees). The parser of WellformednessChecker: the base class's parse, with nothing done for the content.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList } from "../../../../../java/collections.ts";
import type { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { ValidatorSaxParser } from "./ValidatorSaxParser.ts";

export class WellformednessSaxParser extends ValidatorSaxParser {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.parsers.WellformednessSaxParser";

  // @port java:org.adl.validator.packagechecker.parsers.WellformednessSaxParser#<init>()V
  protected override init$(): void {
    super.init$();
    this.mParseSuccess = true;
    this.mParseMessages = JavaArrayList.new$<ValidatorMessage | null>();
    this.configureParser();
  }
  static override new$(): WellformednessSaxParser {
    const o = new WellformednessSaxParser();
    o.init$();
    return o;
  }
}

registerClass(WellformednessSaxParser);
